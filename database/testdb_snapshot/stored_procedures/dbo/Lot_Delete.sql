SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	InputPlan Table의 투입계획을 삭제 또는 삭제취소
-- ======================================================================
-- EXEC dbo.Lot_Delete 'L23010022', 'DELETE', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Lot_Delete](
	@Lot		varchar(50),
	@Gubun		char(8) = 'DELETE',
	@EventUser	varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@PlanID		smallint
			,@LotQty		int
			,@LotStatus		varchar(50)
			,@PrevStatus		varchar(50)

    DECLARE @TranCounter INT;  
    SET @TranCounter = @@TRANCOUNT;  
	
	SET @CurrentTime = GETDATE()
	SET @LotStatus = iif(@Gubun ='DELETE','취소','생성')
	SET @PrevStatus = iif(@Gubun ='DELETE','생성','취소')

	SELECT	 @PlanID = PlanID
			,@LotQty = CurrentQty * iif(@Gubun ='DELETE', -1,1)
	FROM dbo.Lot WITH(NOLOCK)
	WHERE Lot = @Lot
	AND LotStatus = @PrevStatus
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_Delete : Lot의 상태가 "생성"이 아님[Lot = %s, Status = 취소]', 16, -1, @Lot)
		return -10
	end


	BEGIN TRY
	IF @TranCounter = 0
		BEGIN TRANSACTION

		UPDATE dbo.Lot
			SET  LotStatus = @LotStatus
				,EndTime = iif(@Gubun ='DELETE',@CurrentTime,0)
				,EventTime = @CurrentTime
				,EventUser = @EventUser
		WHERE Lot = @Lot
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Lot_Delete : Lot상태 UPDATE실패[Lot = %s]', 16, -1, @Lot)
			return -20
		end

		-- 투입수량을 InputPlan에 반영
		EXEC dbo.InputPlan_ResultQty_Save @PlanID, @LotQty, @CurrentTime, @EventUser

		-- 생산에 필요한 자재를 원자재 창고에서 현장창고로 이동 시킨다.
		EXEC dbo.Lot_Material_Moving @Lot, @LotStatus, '%', @CurrentTime, @EventUser
	
	IF @TranCounter = 0
		COMMIT TRANSACTION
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

		RAISERROR (@ErrorMessage,
					@ErrorSeverity,
					@ErrorState
					);
		return -999
	END CATCH;
	return 0
END
GO
