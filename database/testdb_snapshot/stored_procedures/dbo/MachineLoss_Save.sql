SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MachineLoss Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.MachineLoss_Save 5
CREATE OR ALTER PROCEDURE [dbo].[MachineLoss_Save](
       @DayCount	smallint
)
AS
BEGIN
	SET NOCOUNT ON

    DECLARE  @SumDate		datetime
			,@TranCounter	int;

	SET @SumDate = GETDATE() - @DayCount
    SET @TranCounter = @@TRANCOUNT;  

	CREATE TABLE #Imsi (
		[SumDate] [date] NOT NULL,
		[Machine] [varchar](50) NOT NULL,
		[Loss] [varchar](50) NOT NULL,
		[LossTime] [int] NOT NULL,
		[EventTime] [datetime] NOT NULL,
		[EventUser] [varchar](50) NOT NULL,
	 ) 
	-- 생산실적에서 RUN시간을 집계 한다
	INSERT INTO #Imsi
	SELECT CAST(FinishTime as date) as SumDate
		,Machine
		,N'RUN' as Loss
		,SUM(DATEDIFF(SECOND, InputTime, FinishTime)-StopTime) as LossTime
		,GETDATE() as EventTime
		,'SYSTEM' as EventUser
	FROM dbo.ProcessResult WITH(NOLOCK)
	WHERE FinishTime > @SumDate
	GROUP BY CAST(FinishTime as date), Machine

	--설비중지 이력에서 유실시간을 집계 한다.
	INSERT INTO #Imsi
	SELECT CAST(ReleaseTime as date) as SumDate
		,Machine
		,StopCode as Loss
		,SUM(DATEDIFF(SECOND, StopTime, ReleaseTime)) as LossTime
		,GETDATE() as EventTime
		,'SYSTEM' as EventUser
	FROM dbo.MachineStop WITH(NOLOCK)
	WHERE ReleaseTime > @SumDate
	GROUP BY CAST(ReleaseTime as date), Machine, StopCode

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		INSERT INTO dbo.MachineLoss
		SELECT a.*
		FROM #Imsi a
			LEFT JOIN dbo.MachineLoss b ON b.SumDate = a.SumDate AND b.Machine = a.Machine AND b.Loss = a.Loss
		WHERE b.SumDate is NULL


		UPDATE a
		SET LossTime = b.LossTime
			,EventTime = b.EventTime
			,EventUser = b.EventUser
		FROM dbo.MachineLoss a
			JOIN #Imsi b ON b.SumDate = a.SumDate AND b.Machine = a.Machine AND b.Loss = a.Loss

		DROP TABLE #Imsi

		IF @TranCounter = 0
			COMMIT TRANSACTION
		return 0

	END TRY
	BEGIN CATCH
		DECLARE @ErrorMessage NVARCHAR(4000);
		DECLARE @ErrorSeverity INT;
		DECLARE @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

	IF @TranCounter = 0
		ROLLBACK TRANSACTION

		DROP TABLE #Imsi

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
