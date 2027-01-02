SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot를 중지를 해제 시켜 StopList Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.LotStop_Release 1001,'해제테스트','이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[LotStop_Release](
	 @StopID		int
	,@ReleaseReason	varchar(4000)
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@TranCounter	int
			,@Cnt			int
			,@Lot			varchar(50)
			,@PrevLotStatus varchar(50)

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;  

	SELECT @Lot = Lot, @PrevLotStatus = LotStatus FROM dbo.LotStop WITH(NOLOCK) WHERE StopID = @StopID AND Status = '중지'
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.LotStopiet_Release : 중지중인 Data가 없습니다.[StopID = %d]', 16, -1, @StopID)
		return -10
	end

	BEGIN TRY
	IF @TranCounter = 0
		BEGIN TRANSACTION

		UPDATE dbo.LotStop
		SET Status = '해제'
			,ReleaseTime = @CurrentTime
			,ReleaseReason = @ReleaseReason
			,ReleaseWorker = @EventUser
			,EventTime = @CurrentTime
			,EventUser = @EventUser
		WHERE StopID = @StopID

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.LotStopiet_Release : 저장 에러 발생[StopID = %d]', 16, -1, @StopID)
			return -100
		end

		UPDATE dbo.Lot
		SET LotStatus = @PrevLotStatus
		WHERE Lot = @Lot
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.LotStopiet_Release : Lot상태변경 에러 발생[Lot = %s]', 16, -1, @Lot)
			return -110
		end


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
