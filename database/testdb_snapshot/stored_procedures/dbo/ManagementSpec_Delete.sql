SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ManagementSpec Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.ManagementSpec_Delete 'HP22120001', 10, 199
CREATE OR ALTER PROCEDURE [dbo].[ManagementSpec_Delete](
	@Management varchar(50),
	@Process smallint,
	@Spec smallint
)
AS
BEGIN
	SET NOCOUNT ON

	DELETE
	FROM dbo.ManagementSpec
	WHERE Management = @Management
	AND Process = @Process
	AND Spec = @Spec

	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.ManagementSpec_Delete : 삭제 에러 발생[Management = %s, Process = %d, Spec = %d]', 16, -1, @Management, @Process, @Spec)
		return -30
	end

	return 0
END
GO
