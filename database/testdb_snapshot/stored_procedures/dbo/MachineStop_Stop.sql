SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Machine를 중지시켜 StopList Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.MachineStop_Stop 'M0001', '설비고장', '중지테스트','이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MachineStop_Stop](
	 @Machine		varchar(50)
	,@StopCode		varchar(50)
	,@StopReason	varchar(4000)
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE	 @CurrentTime	datetime
			,@TranCounter	int
			,@StopID		int
			,@PrevStatus	varchar(50)
			,@Cnt			smallint;

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;

	SELECT @PrevStatus = [Status], @StopID = StopID FROM dbo.Machine WITH(NOLOCK) WHERE Machine = @Machine
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.MachineStop_Stop : Machine 지정이 잘못되었습니다.[Machine = %s]', 16, -1, @Machine)
		return -10
	end

	IF @PrevStatus = 'STOP'
	begin
		raiserror('dbo.MachineStop_Stop : 설비가 이미 중지되어 있습니다.[상태 = %s]', 16, -1, @PrevStatus)
		return -20
	end

	SET @Cnt = LEN(@StopReason) 
	IF @Cnt < 5
	begin
		raiserror('dbo.MachineStop_Stop : 중지사유는 5글자 이상지정해야 합니다.[글자수 = %d]', 16, -1, @Cnt)
		return -30
	end
	
	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		INSERT INTO dbo.MachineStop
					(Machine,	StopCode,		[Status],		StopTime,		StopReason,		StopWorker,
					PrevStatus,	ReleaseTime,	ReleaseReason,	ReleaseWorker,	EventTime,		EventUser)  
			VALUES (@Machine,	@StopCode,		'STOP',			@CurrentTime,	@StopReason,	@EventUser,
					@PrevStatus,0,				'',				'',				@CurrentTime,	@EventUser);  
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.MachineStop_Stop : 저장 에러 발생[Machine = %s, StopCode = %s, Status = %s]', 16, -1, @Machine,@StopCode,@PrevStatus)
			return -100
		end

		UPDATE dbo.Machine
		SET Status = 'STOP'
			,StopID = @@IDENTITY
		WHERE Machine = @Machine
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.MachineStop_Stop : Machine상태변경 에러 발생[Machine = %s]', 16, -1, @Machine)
			return -110
		end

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

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
