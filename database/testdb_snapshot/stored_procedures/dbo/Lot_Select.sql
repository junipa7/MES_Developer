SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	투입계획에의해 투입된 Lot를 조회한다
-- ======================================================================
-- EXEC dbo.Lot_Select 1
CREATE OR ALTER PROCEDURE [dbo].[Lot_Select](
	@PlanID	smallint
)
AS
BEGIN
	SET NOCOUNT ON


	SELECT *
	FROM dbo.Lot WITH(NOLOCK)
	WHERE PlanID = @PlanID
	--AND LotStatus <> '취소'


	return 0
END
GO
