SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Alarm Table에 Data를 삭제한다
-- ======================================================================
-- EXEC dbo.Alarm_Delete 1000
CREATE OR ALTER PROCEDURE [dbo].[Alarm_Delete](
	@Alarm varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	-- 바로 삭제 실행
	DELETE FROM dbo.Alarm WHERE Alarm = @Alarm
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Alarm_Delete : 삭제 에러 발생[Alarm = %s]', 16, -1, @Alarm)
		return -10
	end

	return 0
END
GO
