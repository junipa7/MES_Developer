SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ProcessResult Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.ProcessResult_Save 10,'투입','시작/완료','작업공정', 'N', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[ProcessResult_Save](
		@Lot		varchar(50)
      ,@Seq			smallint
      ,@RoutingNo	int
      ,@Process		smallint
      ,@RepeatSeq	smallint
      ,@Work		varchar(50)
      ,@PlanTime	datetime
      ,@InputTime	datetime
      ,@FinishTime	datetime
      ,@InputQty	int
      ,@DefectQty	int
      ,@ResultQty	int
      ,@Machine		varchar(50)
      ,@StopTime	int
      ,@EventTime	datetime
      ,@EventUser	varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @TranCounter	int
			,@SaveType		varchar(50)

	SET @TranCounter = @@TRANCOUNT; 

	--Lot의 총중지 시간을 구한다.
	SELECT @StopTime = ISNULL(SUM(DATEDIFF(minute,  StopTime, ReleaseTime)),0)
	FROM dbo.LotStop WITH(NOLOCK)
	WHERE Lot = @Lot
	AND Seq = @Seq
	AND [Status] = '해제'

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		-- 이미 ProcessResult번호가 있는지 확인, 찾지 못하면 새로추가한다
		IF NOT EXISTS (SELECT * FROM dbo.ProcessResult WHERE Lot = @Lot AND Seq = @Seq)
		begin
			SET @SaveType = 'UPDATE'

			INSERT INTO dbo.ProcessResult VALUES(
					@Lot		,@Seq		,@RoutingNo	,@Process		,@RepeatSeq
					,@Work		,@PlanTime	,@InputTime	,@FinishTime	,@InputQty
					,@DefectQty	,@ResultQty	,@Machine	,@StopTime		,@EventTime
					,@EventUser);
			IF @@ROWCOUNT = 0
			begin
				raiserror('dbo.ProcessResult_Save : INSERT 에러 발생[Lot = %s, Seq = %d]', 16, -1, @Lot,@Seq)
				return -10
			end
		end
		ELSE
		begin
			SET @SaveType = 'INSERT'

			UPDATE dbo.ProcessResult
			SET 
				RoutingNo = @RoutingNo,
				Process = @Process,
				RepeatSeq = @RepeatSeq,
				Work = @Work,
				PlanTime = @PlanTime,
				InputTime = @InputTime,
				FinishTime = @FinishTime,
				InputQty = @InputQty,
				DefectQty = @DefectQty,
				ResultQty = @ResultQty,
				Machine = @Machine,
				StopTime = @StopTime,
				EventTime = @EventTime,
				EventUser = @EventUser
			WHERE Lot = @Lot AND Seq = @Seq
			IF @@ROWCOUNT = 0
			begin
				raiserror('dbo.ProcessResult_Save : UPDATE 에러 발생[Lot = %s, Seq = %d]', 16, -1, @Lot,@Seq)
				return -20
			end
		end

		--변경이력을 History 테이블에 저장
		EXEC dbo.ProcessResultHistory_Save @SaveType, @Lot, @Seq

		IF @TranCounter = 0
			COMMIT TRANSACTION

		return 0

	END TRY
	BEGIN CATCH
		Declare @ErrorMessage NVARCHAR(4000);
		Declare @ErrorSeverity INT;
		Declare @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
