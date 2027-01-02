SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Process Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.Process_Delete 10
CREATE OR ALTER PROCEDURE [dbo].[Process_Delete](
	@Process smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.Process
	WHERE Process = @Process
	
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Delete : 삭제 에러 발생[Process = %d]', 16, -1, @Process)
		return -10
	end

	return 0
END
GO
