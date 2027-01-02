SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	지정된 Lot, 공정의을 완료처리를 취소합니다.
-- ======================================================================
-- EXEC dbo.Lot_Process_Cancel 'L23010024', 2, '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Process_Cancel](
	@Lot		varchar(50),
	@Seq		smallint,
	@EventUser	varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@LotStatus		varchar(50)
			,@Machine		varchar(50)
			,@MachineFlag	char(1)
			,@Process		smallint
			,@RepeatSeq		smallint
			,@Work			varchar(50)
			,@PrevSeq		smallint
			,@PrevRoutingNo	int
			,@DefectQty		int
			,@TranCounter	int
			,@Return		smallint
			,@LeadTime		int;

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;  

	SET @PrevSeq = @Seq - 1;  

	--Lot 정보에서 관리번호를 가져온다
	SELECT @LotStatus = LotStatus FROM dbo.Lot WITH(NOLOCK) WHERE Lot= @Lot AND Seq = @Seq
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Cancel : Lot 없음[Lot = %s, Seq = %d]', 16, -1, @Lot, @Seq)
		return -10
	end

	--Lot의 상태가  '생성','진행' 인 경우에만 실적처리 할수 있음.
	IF @LotStatus Not In ('생성','진행','종료')
	begin
		raiserror('dbo.Lot_Process_Cancel : Lot를 진행할수 없는 상태[현재상태 = %s]', 16, -1, @LotStatus)
		return -20
	end

	SELECT	  @Process = Process
			, @RepeatSeq = RepeatSeq
			, @PrevRoutingNo = RoutingNo
			, @Machine = Machine
			, @Work = Work
			,@LeadTime = DATEDIFF(SECOND, FinishTime, InputTime)
	FROM dbo.ProcessResult WITH(NOLOCK) WHERE Lot= @Lot AND Seq = @PrevSeq
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Cancel : 취소할 실적 없음[Lot = %s, Seq = %d]', 16, -1, @Lot, @PrevSeq)
		return -30
	end

	SELECT @MachineFlag = MachineFlag FROM dbo.Process WITH(NOLOCK) WHERE Process = @Process
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Cancel : 공정번호 없음[Process = %d]', 16, -1, @Process)
		return -20
	end

	-- 설비 사용공정이 아니면 설비코드를 공백으로 반영
	IF @MachineFlag = 'N'
		SET @Machine = ''

	-- 삭제할 불량수량 Count
	SELECT @DefectQty = ISNULL(-1 * SUM(Qty), 0) FROM dbo.DefectResult 	WHERE Lot= @Lot AND Seq = @PrevSeq

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		IF @Work = '완료'
		begin
			--자재를 소진을 취소한다
			EXEC dbo.Process_Material_Moving @Lot, @PrevSeq, '취소', @CurrentTime, @EventUser

			--재작업이면 추가로 원창에서 자재를 반납한다.
			IF @RepeatSeq > 1
				EXEC dbo.Lot_Material_Moving @Lot, '취소', @Process, @CurrentTime, @EventUser

			--KPI집계를 위하여 RUN시간을 감소반영
			IF @MachineFlag = 'Y'
				EXEC dbo.MachineLoss_Add @Machine,'RUN', @LeadTime, @CurrentTime, @EventUser
		end

		--실적취소에 따른 설비 상태 변경
		IF @MachineFlag = 'Y'
			EXEC dbo.Lot_Machine_Cancel @Machine, @PrevRoutingNo, @CurrentTime, @EventUser

		--불량정보를 삭제 한다
		IF @DefectQty < 0
			EXEC dbo.DefectResult_Delete @Lot, @PrevSeq

		--검사실적을 삭제 한다
		EXEC dbo.SpecResult_Delete @Lot, @PrevSeq

		--공정실적을 삭제 한다
		EXEC dbo.ProcessResult_Delete @Lot, @PrevSeq

		--최초 공정이면 Lot 초기화하고 아니면 이전공정정보로 변경
		EXEC dbo.Lot_Status_Save @Lot, @PrevSeq, @PrevRoutingNo, @DefectQty, @CurrentTime, @EventUser

		IF @TranCounter = 0
			COMMIT TRANSACTION

		return 0

	END TRY
	BEGIN CATCH
		DECLARE @ErrorMessage NVARCHAR(4000);
		DECLARE @ErrorSeverity INT;
		DECLARE @ErrorState INT;

		SELECT
			@ErrorMessage = ERROR_MESSAGE(),
			@ErrorSeverity = ERROR_SEVERITY(),
			@ErrorState = ERROR_STATE();
		
		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;


END
GO
