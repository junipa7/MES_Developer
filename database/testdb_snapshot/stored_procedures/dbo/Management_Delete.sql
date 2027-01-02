SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Management Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.Management_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[Management_Delete](
	@Management varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	IF EXISTS (SELECT * FROM dbo.ManagementSpec WITH(NOLOCK) WHERE Management = @Management)
	begin
		raiserror('dbo.Management_Delete : dbo.ManagementSpec에 사양정보가 존재하기 때문에 삭제 불가[Management = %s]', 16, -1, @Management)
		return -10
	end

	IF EXISTS (SELECT * FROM dbo.BillOfMaterial WITH(NOLOCK) WHERE Management = @Management)
	begin
		raiserror('dbo.Management_Delete : dbo.BillOfMaterial에 BOM정보가 존재하기 때문에 삭제 불가[Management = %s]', 16, -1, @Management)
		return -20
	end

	DELETE
	FROM dbo.Management
	WHERE Management = @Management
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Management_Delete : 삭제 에러 발생[Management = %d]', 16, -1, @Management)
		return -30
	end

	return 0
END
GO
