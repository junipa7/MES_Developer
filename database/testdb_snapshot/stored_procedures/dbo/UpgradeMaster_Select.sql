SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO






-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호 SPEC을 조회합니다.
-- ======================================================================
-- EXEC dbo.UpgradeMaster_Select '%', '%'
-- EXEC dbo.UpgradeMaster_Select 'MES_InputPlan', 'Excel_Sheet'
CREATE OR ALTER PROCEDURE [dbo].[UpgradeMaster_Select](
	 @FileName	varchar(50)
	,@Type		varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	SELECT	m.FileName, m.Type, m.FileID, h.Version
	FROM dbo.UpgradeMaster m
		Join dbo.UpgradeHistory h WITH(NOLOCK) ON h.HistoryID = m.HistoryID
	WHERE m.FileName Like @FileName
	AND m.Type Like @Type
	AND m.IsUse = 'Y'
	ORDER BY m.FileID
	


	return 0
END
GO
