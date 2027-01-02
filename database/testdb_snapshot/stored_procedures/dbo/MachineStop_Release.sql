SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Machine를 중지를 해제 시켜 StopList Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.MachineStop_Release 1001,'해제테스트','이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MachineStop_Release](
	 @StopID		int
	,@ReleaseReason	varchar(4000)
	,@EventUser		varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE	  @CurrentTime	datetime
			, @TranCounter	int  
			, @Cnt			int
			, @Machine		varchar(50)
			, @StopCode		varchar(50)
			, @PrevStatus	varchar(50)
			, @LeadTime		int;

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;  

	SELECT	  @Machine = Machine
			, @StopCode = StopCode
			, @PrevStatus = PrevStatus
			, @LeadTime = DATEDIFF(SECOND, StopTime, @CurrentTime)
	FROM dbo.MachineStop WITH(NOLOCK)
	WHERE StopID = @StopID
	AND Status = 'STOP';
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.MachineStop_Release : 중지중인 Data가 없습니다.[StopID = %d]', 16, -1, @StopID)
		return -10
	end

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		UPDATE dbo.MachineStop
		SET Status = 'RELEASE'
			,ReleaseTime = @CurrentTime
			,ReleaseReason = @ReleaseReason
			,ReleaseWorker = @EventUser
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		WHERE StopID = @StopID

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.MachineStop_Release : 저장 에러 발생[StopID = %d]', 16, -1, @StopID)
			return -100
		end

		UPDATE dbo.Machine
		SET Status = @PrevStatus
			,StopID = 0
		WHERE Machine = @Machine
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.MachineStop_Release : Machine상태변경 에러 발생[Machine = %s]', 16, -1, @Machine)
			return -110
		end

		--KPI집계를 위하여 STOP시간을 추가반영
		--PRINT '---> EXEC dbo.MachineLoss_Add ''' + @Machine +''', '''+ @StopCode +''', '+ @LeadTime +', '''+ CONVERT(varchar(50), @CurrentTime, 21) +''', '''+ @EventUser+''''
		EXEC dbo.MachineLoss_Add @Machine, @StopCode, @LeadTime, @CurrentTime, @EventUser

		IF @TranCounter = 0
			COMMIT TRANSACTION

	END TRY
	BEGIN CATCH
		DECLARE @ErrorMessage NVARCHAR(4000);
		DECLARE @ErrorSeverity INT;
		DECLARE @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
