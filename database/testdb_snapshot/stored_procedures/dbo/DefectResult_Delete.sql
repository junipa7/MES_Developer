SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	DefectResult Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.DefectResult_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[DefectResult_Delete](
	@Lot varchar(50),
	@Seq smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.DefectResult
	WHERE Lot = @Lot
	AND	Seq = @Seq
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.DefectResult_Delete : 삭제 에러 발생[Lot번호 = %s, Seq =%d]', 16, -1, @Lot, @Seq)
		return -10
	end

	return 0
END
GO
