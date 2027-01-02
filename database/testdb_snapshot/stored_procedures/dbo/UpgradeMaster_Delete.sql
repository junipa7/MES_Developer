SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	UpgradeMaster Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.UpgradeMaster_Delete 'MES_InputPlan', 'Excel_Sheet'
CREATE OR ALTER PROCEDURE [dbo].[UpgradeMaster_Delete](
	 @FileName		varchar(50)
	,@Type			varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	UPDATE dbo.UpgradeMaster
	SET IsUse = 'N'
	WHERE FileName = @FileName
	AND Type = @Type

	return 0
END
GO
