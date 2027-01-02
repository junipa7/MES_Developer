SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO







-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호 SPEC을 조회합니다.
-- ======================================================================
-- EXEC dbo.UpgradeHistory_Select 15
CREATE OR ALTER PROCEDURE [dbo].[UpgradeHistory_Select](
	 @FileID	int
)
AS
BEGIN
	SET NOCOUNT ON

	SELECT TOP 10
			 Version
			,HistoryID
			,EventDate
			,EventUser
	FROM dbo.UpgradeHistory WITH(NOLOCK)
	WHERE FileID = @FileID
	ORDER BY HistoryID DESC

	return 0
END
GO
