SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	InputPlan Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.InputPlan_Select '2023-01-01', '2023-01-31', ''
-- EXEC dbo.InputPlan_Select '2023-01-01', '2023-01-31', 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[InputPlan_Select](
	@Startdate	varchar(50),
	@Enddate varchar(50),
	@Management varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF trim(@Management) = ''
		SELECT *
		FROM dbo.InputPlan WITH(NOLOCK)
		WHERE PlanDate between @Startdate and @Enddate
	else
		SELECT *
		FROM dbo.InputPlan WITH(NOLOCK)
		WHERE PlanDate between @Startdate and @Enddate
		AND Management = @Management

	return 0
END
GO
