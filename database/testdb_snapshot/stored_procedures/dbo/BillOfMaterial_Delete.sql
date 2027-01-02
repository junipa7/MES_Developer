SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	BillOfMaterial Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.BillOfMaterial_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[BillOfMaterial_Delete](
	@Management varchar(50),
	@Seq smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.BillOfMaterial
	WHERE Management = @Management
	AND	Seq = @Seq
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.BillOfMaterial_Delete : 삭제 에러 발생[Management번호 = %s, Seq =%d]', 16, -1, @Management, @Seq)
		return -10
	end

	return 0
END
GO
