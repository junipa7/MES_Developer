SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Management Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.Management_Select '전체'
-- EXEC dbo.Management_Select 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[Management_Select](
	@Management	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF @Management = '전체'
		SELECT *
		FROM dbo.Management WITH(NOLOCK)
	else
		SELECT *
		FROM dbo.Management WITH(NOLOCK)
		WHERE Management = @Management


	return 0
END
GO
