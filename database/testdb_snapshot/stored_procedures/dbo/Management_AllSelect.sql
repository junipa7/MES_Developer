SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호를 신규로 생성한다
-- ======================================================================
-- EXEC dbo.Management_Select 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[Management_AllSelect](
	@Management	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	EXEC dbo.Management_Lengthwise @Management

	SELECT m.Process, m.Spec, s.Name, s.Type, m.value, m.Min, m.Max, m.EventTime, m.EventUser
	FROM dbo.ManagementSpec m WITH(NOLOCK)
		JOIN dbo.Spec s WITH(NOLOCK) ON s.Spec = m.Spec
	WHERE m.Management = @Management

	--EXEC dbo.BillOfMaterial_Treeview @Management
END
GO
