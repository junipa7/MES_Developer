SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO







-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호 SPEC을 조회합니다.
-- ======================================================================
-- EXEC dbo.UpgradeFiles_Select
CREATE OR ALTER PROCEDURE [dbo].[UpgradeFiles_Select]
AS
BEGIN
	SET NOCOUNT ON

	SELECT	FileName, Version, EventTime, EventUser
	FROM dbo.UpgradeFiles

	return 0
END
GO
