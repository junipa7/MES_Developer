SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	지정된 Lot, 공정을 완료입력 처리 합니다.
-- ======================================================================
-- EXEC dbo.Lot_Process_Run 'L23010024', 10004, 'M0001', 0, '1001,0;1002,0;1003,0', '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[Lot_Process_Run](
	@Lot				varchar(50),
	@RoutingNo			int,
	@Machine			varchar(50),
	@DefectQty			int,
	@DefectInfo			varchar(8000),
	@EventUser			varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@Process		smallint
			,@Work			varchar(50)
			,@MachineFlag	char(1)
			,@NextRoutingNo	int
			,@ReworkNo		int
			,@NextNo		int
			,@PlanLeadTime	smallint
			,@Seq			smallint
			,@NextSeq		smallint
			,@RepeatSeq		smallint

			,@InputTime		datetime
			,@PlanTime		datetime
			,@CurrentQty	int
			,@LotStatus		varchar(50)

			,@ResultQty		int
			,@Result		varchar(50)
			,@TranCounter	int
			,@LeadTime		int;

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;

	--PRINT '=======>dbo.Lot_Process_Run 시작됨'

	-- ROUTING에서 실적 처리할 현재 공정 정보를 가져온다
	SELECT	 @Process = Process
			,@Work = Work
			,@NextNo = NextNo
			,@ReworkNo = ReworkNo
			,@PlanLeadTime = PlanleadTime
	FROM dbo.RoutingProcess WITH(NOLOCK)
	WHERE RoutingNo = @RoutingNo
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Run : Routing번호 없음[RoutingNo = %d]', 16, -1, @RoutingNo)
		return -10
	end

	SELECT @MachineFlag = MachineFlag FROM dbo.Process WITH(NOLOCK) WHERE Process = @Process
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Run : 공정번호 없음[Process = %d]', 16, -1, @Process)
		return -20
	end

	-- 설비 사용공정이 아니면 설비코드를 공백으로 반영
	IF @MachineFlag = 'N'
		SET @Machine = ''

	--실적에서 최대 반복홧수를 가져와 1을 증가시킨다.
	SELECT @RepeatSeq = ISNULL(MAX(RepeatSeq)+1, 1)
	FROM dbo.ProcessResult  WITH(NOLOCK)
	WHERE Lot = @Lot and Process = @Process and Work = @Work

	--Lot 정보에서 관리번호를 가져온다
	SELECT	@Seq = Seq
			,@PlanTime = dateadd(minute, @PlanLeadTime, StartTime)
			,@InputTime = PrevProcessTime
			,@LotStatus = LotStatus
			,@CurrentQty = CurrentQty
	FROM dbo.Lot WITH(NOLOCK)
	WHERE Lot= @Lot
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Process_Run : Lot 없음[Lot = %s]', 16, -1, @Lot)
		return -30
	end

	--Lot의 상태가  '생성','진행' 인 경우에만 실적처리 할수 있음.
	IF @LotStatus Not In ('생성','진행')
	begin
		raiserror('dbo.Lot_Process_Run : Lot를 진행할수 없는 상태[현재상태 = %s]', 16, -1, @LotStatus)
		return -40
	end

	IF @DefectQty > @CurrentQty
	begin
		raiserror('dbo.Lot_Process_Run : 불량수량이 너무 많음[DefectQty = %d]', 16, -1, @DefectQty)
		return -50
	end

	SET @ResultQty = @CurrentQty - @DefectQty

	-- 검사공정의 검사결과를 가쟈온다.(사용자 정의 함수)
	SET @Result = dbo.LotSpecJudgment(@Lot)

	--검사공정인대 검사실적이 없으면 에러처리
	IF @Result = 'ER'
	begin
		raiserror('dbo.Lot_Process_Run : 검사 실적을 먼저 입력하세요[Lot = %s, 공정 = %d]', 16, -1, @Lot, @Process)
		return -60
	end
	--검사결과에 NG 이면 재작업진행 OK이면 정상진행
	ELSE IF @Result = 'NG'
		SET @NextRoutingNo = @ReworkNo
	ELSE
		SET @NextRoutingNo = @NextNo

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		--불량정보를 저장 한다
		EXEC dbo.DefectResult_Save @Lot, @Seq, @DefectInfo, @CurrentTime, @EventUser 

		--공정실적을 저장 한다
		EXEC dbo.ProcessResult_Save	@Lot		,@Seq		,@RoutingNo	,@Process		,@RepeatSeq
									,@Work		,@PlanTime	,@InputTime	,@CurrentTime	,@CurrentQty
									,@DefectQty	,@ResultQty	,@Machine	,0				,@CurrentTime
									,@EventUser

		--설비의 상태를 변환한다.
		IF @MachineFlag = 'Y'
			EXEC dbo.Lot_Machine_Run @Machine, @Process, @Work, @CurrentTime, @EventUser

		IF @Work = '완료'
		begin
			SET @LeadTime = DATEDIFF(SECOND, @InputTime, @CurrentTime)

			--완료작업인 경우에만 자재를 소진한다
			--PRINT 'EXEC dbo.Process_Material_Moving ''' + @Lot + ''',' + CAST(@Seq as varchar(50)) + ', ''소진'', ''' +CONVERT(varchar(50), @CurrentTime, 21)+''', '''+@EventUser+''''
			EXEC dbo.Process_Material_Moving @Lot, @Seq, '소진', @CurrentTime, @EventUser

			--재작업이면 추가로 원창에서 자재를 가져온다.
			IF @Result = 'NG'
				EXEC dbo.Lot_Material_Moving @Lot, '정상', @Process, @CurrentTime, @EventUser

			--KPI집계를 위하여 RUN시간을 추가반영
			IF @MachineFlag = 'Y'
				EXEC dbo.MachineLoss_Add @Machine,'RUN', @LeadTime, @CurrentTime, @EventUser
		end

		-- Lot의 상태를 변경한다.
		IF @ResultQty = 0
			--현재수량이 없으면 Lot를 폐기처리 한다
			 EXEC dbo.Lot_Lotout_Save @Lot, @CurrentTime, @EventUser
		ELSE
		begin
			--Lot의 Seq는 실적처리한 공정 다음을 가리켜야 하기 때문에 1을 증가시킴
			SET @NextSeq = @Seq + 1
			--현재수량이 있으면 Lot정보를 갱신한다.
			EXEC dbo.Lot_Status_Save @Lot, @NextSeq, @NextRoutingNo, @DefectQty, @CurrentTime, @EventUser
		end

		IF @TranCounter = 0
			COMMIT TRANSACTION
	return 0

	END TRY
	BEGIN CATCH
	   DECLARE @ErrorMessage NVARCHAR(4000)
			   ,@ErrorSeverity INT
			   ,@ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;

END
GO
