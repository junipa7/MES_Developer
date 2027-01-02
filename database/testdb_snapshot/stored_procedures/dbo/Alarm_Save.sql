SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Alarm Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.Alarm_Save 1000, '불량과다', '2022-12-31', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Alarm_Save](
	@Alarm		varchar(50),
	@Name		varchar(50),
	@EventTime	datetime,
	@EventUser	varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime

	SET @CurrentTime = GETDATE()


	-- 이미 Alarm번호가 있는지 확인하고 찾지 못하면 새로추가한다
	IF EXISTS (SELECT * FROM dbo.Alarm WHERE Alarm = @Alarm)
	begin
		UPDATE dbo.Alarm
		SET [Name] = @Name,
			EventTime = @CurrentTime,
			EventUser = @EventUser
		WHERE Alarm = @Alarm

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Alarm_Save : 저장 에러 발생[Alarm = %s:%s]', 16, -1, @Alarm, @Name)
			return -10
		end
	end
	ELSE
	begin
		INSERT INTO dbo.Alarm VALUES(@Alarm, @Name, @CurrentTime, @EventUser);

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Alarm_Save : 저장 에러 발생[Alarm = %s:%s]', 16, -1, @Alarm, @Name)
			return -20
		end
	end

	return 0
END
GO
