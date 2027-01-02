SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호를 신규로 생성한다
-- ======================================================================
-- EXEC dbo.BillOfMaterial_Treeview 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[BillOfMaterial_Treeview](
	@Management	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON


	SELECT
		 b.Management
		,b.Seq
		,b.Level
		,b.Parents
		,b.Material
		,m.Name
		,m.Type
		,b.Process
		,p.Name as ProcName
		,b.Qty
		,b.EventTime
		,b.EventUser
	FROM dbo.BillOfMaterial b WITH(NOLOCK)
		LEFT JOIN dbo.Process p WITH(NOLOCK) ON p.Process = b.Process
		LEFT JOIN dbo.Material m WITH(NOLOCK) ON m.Material = b.Material
	WHERE Management = @Management
	ORDER BY Level, Seq

END
GO
