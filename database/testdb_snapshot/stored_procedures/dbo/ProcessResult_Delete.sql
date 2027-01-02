SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ProcessResult Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.ProcessResult_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[ProcessResult_Delete](
	@Lot varchar(50),
	@Seq smallint
)
AS
BEGIN
	SET NOCOUNT ON

	--변경이력을 History 테이블에 저장
	EXEC dbo.ProcessResultHistory_Save 'DELETE', @Lot, @Seq

	DELETE
	FROM dbo.ProcessResult
	WHERE Lot = @Lot
	AND	Seq = @Seq
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.ProcessResult_Delete : 삭제 에러 발생[Lot번호 = %s, Seq =%d]', 16, -1, @Lot, @Seq)
		return -10
	end

	return 0
END
GO
