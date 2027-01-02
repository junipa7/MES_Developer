SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot가 생성되면 InputPlan Table의 수량을 UPDATE
-- ======================================================================
-- EXEC dbo.InputPlan_ResultQty_Save 1, 100, '2023-01-01 12:00:00','이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[InputPlan_ResultQty_Save](
	@PlanID		smallint,
	@LotQty		int,
	@EventTime	datetime,
	@EventUser	varchar(50) = 'SYSTEM'
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE	 @PlanQty	int
			,@ResultQty	int
			,@CheckQty	int
			,@Status	varchar(50)

	SELECT @PlanQty = PlanQty, @ResultQty = ResultQty FROM dbo.InputPlan WITH(NOLOCK) WHERE PlanID = @PlanID
	IF @@ROWCOUNT = 0
	begin
		raiserror('InputPlan_ResultQty_Save : PlanID가 없음[PlanID = %d]', 16, -1, @PlanID)
		return -10
	end

	SET @CheckQty = @PlanQty - @ResultQty
	IF @CheckQty < @LotQty
	begin
		raiserror('InputPlan_ResultQty_Save : Lot수량이 잔량보다 큽니다[%d].', 16, -1, @LotQty)
		return -20
	end

	IF @CheckQty < 1
		SET @Status = '투입완료'
	ELSE IF @ResultQty +  @LotQty  = 0
		SET @Status = '계획수립'
	ELSE
		SET @Status = '투입진행'

	UPDATE dbo.InputPlan
	SET [Status] = @Status,
		ResultQty = ResultQty + @LotQty,
		EventTime = @EventTime,
		EventUser = @EventUser
	WHERE PlanID = @PlanID

	IF @@ROWCOUNT = 0
	begin
		raiserror('InputPlan_ResultQty_Save : UPDATE 에러 발생[PlanID = %d]', 16, -1, @PlanID)
		return -30
	end

	return 0
END
GO
