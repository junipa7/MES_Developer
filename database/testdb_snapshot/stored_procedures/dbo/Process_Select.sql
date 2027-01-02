SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Process Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.Process_Select '전체'
-- EXEC dbo.Process_Select '작업공정'
CREATE OR ALTER PROCEDURE [dbo].[Process_Select](
	@Gubun	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF @Gubun = '전체'
		SELECT *
		FROM dbo.Process WITH(NOLOCK)
	else
		SELECT *
		FROM dbo.Process WITH(NOLOCK)
		WHERE Type = @Gubun


	return 0
END
GO
