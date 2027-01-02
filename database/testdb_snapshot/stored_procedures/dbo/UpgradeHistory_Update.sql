SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호 SPEC을 조회합니다.
-- ======================================================================
-- EXEC dbo.UpgradeHistory_Update 15
CREATE OR ALTER PROCEDURE [dbo].[UpgradeHistory_Update](
	  @HistoryID	int
	, @TextData		varchar(MAX)
	, @EventUser	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	UPDATE dbo.UpgradeHistory
	SET Data = @TextData
		,EventDate = getdate()
		,EventUser = @EventUser
	WHERE HistoryID = @HistoryID

	return 0
END
GO
