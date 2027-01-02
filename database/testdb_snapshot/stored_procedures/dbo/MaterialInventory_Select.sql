SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO






-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MaterialInventory Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.MaterialInventory_Select 'WH100'
CREATE OR ALTER PROCEDURE [dbo].[MaterialInventory_Select](
	@WhereHouse	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF @WhereHouse = '전체'
		SELECT	  a.WhereHouse, b.Name, b.Type
				, CASE WHEN b.Type = '현장창고' THEN
					(SELECT TOP 1 WhereHouse FROM dbo.WhereHouse WHERE Factory = b.Factory AND Line = 0)
				  ELSE '' END as PHouse
				, b.Factory, b.Line, a.Material, c.Name, a.Status, a.Qty, a.EventTime, a.EventUser
		FROM dbo.MaterialInventory a WITH(NOLOCK)
			JOIN dbo.WhereHouse b WITH(NOLOCK) ON b.WhereHouse = a.WhereHouse
			JOIN dbo.Material c WITH(NOLOCK) ON c.Material = a.Material

	ELSE
		SELECT	  a.WhereHouse, b.Name, b.Type
				, CASE WHEN b.Type = '현장창고' THEN
					(SELECT TOP 1 WhereHouse FROM dbo.WhereHouse WHERE Factory = b.Factory AND Line = 0)
				  ELSE '' END as PHouse
				, b.Factory, b.Line, a.Material, c.Name, a.Status, a.Qty, a.EventTime, a.EventUser
		FROM dbo.MaterialInventory a WITH(NOLOCK)
			JOIN dbo.WhereHouse b WITH(NOLOCK) ON b.WhereHouse = a.WhereHouse
			JOIN dbo.Material c WITH(NOLOCK) ON c.Material = a.Material
		WHERE a.WhereHouse = @WhereHouse

	return 0
END
GO
