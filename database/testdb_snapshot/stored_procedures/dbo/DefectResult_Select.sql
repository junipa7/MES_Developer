SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	DefectResult Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.DefectResult_Select 'L23010024'
CREATE OR ALTER PROCEDURE [dbo].[DefectResult_Select](
	@Lot	 varchar(50),
	@Seq	smallint
)
AS
BEGIN
	SET NOCOUNT ON

	SELECT *
	FROM dbo.DefectResult WITH(NOLOCK)
	WHERE Lot = @Lot
	AND Seq = @Seq

	return 0
END
GO
