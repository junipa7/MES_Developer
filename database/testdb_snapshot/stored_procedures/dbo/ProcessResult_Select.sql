SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ProcessResult Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.ProcessResult_Select 'L23010024'
CREATE OR ALTER PROCEDURE [dbo].[ProcessResult_Select](
	@Lot	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON


	SELECT *
	FROM dbo.ProcessResult WITH(NOLOCK)
	WHERE Lot = @Lot
	

	return 0
END
GO
