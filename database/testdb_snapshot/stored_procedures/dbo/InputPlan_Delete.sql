SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	InputPlan Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.InputPlan_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[InputPlan_Delete](
	@PlanID		smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.InputPlan
	WHERE PlanID = @PlanID
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.InputPlan_Delete : 삭제 에러 발생[PlanID = %d]', 16, -1, @PlanID)
		return -10
	end

	return 0
END
GO
