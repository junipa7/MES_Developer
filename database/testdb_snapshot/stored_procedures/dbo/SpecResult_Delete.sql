SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	SpecResult Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.SpecResult_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[SpecResult_Delete](
	@Lot	varchar(50),
	@Seq	smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.SpecResult
	WHERE Lot = @Lot
	AND	Seq = @Seq


	return 0
END
GO
