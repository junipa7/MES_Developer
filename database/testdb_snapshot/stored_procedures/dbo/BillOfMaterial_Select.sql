SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	BillOfMaterial Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.BillOfMaterial_Select 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[BillOfMaterial_Select](
	@Management	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	EXEC dbo.Management_Lengthwise @Management

	EXEC dbo.BillOfMaterial_Treeview @Management

	return 0
END
GO
