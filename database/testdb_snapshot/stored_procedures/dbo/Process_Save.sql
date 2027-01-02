SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Process Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.Process_Save 10,'투입','시작/완료','작업공정', 'N', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Process_Save](
	@Process smallint,
	@Name varchar(50),
	@Work varchar(50),
	@Type varchar(50),
	@MachineFlag nchar(1),
	@EventTime as datetime,	--Sheet에서 전달 받기는 하지만 사용하지 않음.
	@EventUser varchar(50) = 'SYSTEM'
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime

	SET @CurrentTime = GETDATE()


	SELECT Code FROM dbo.Code WHERE keyID = 'Process.Work' AND [name] = @Work
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Save : Work 지정 오류[Work = %s]', 16, -1, @Work)
		return -10
	end


	SELECT Code FROM dbo.Code WHERE keyID = 'Process.Type' AND [name] = @Type
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Save : Type 지정 오류[Type = %s]', 16, -1, @Type)
		return -20
	end


	-- 이미 Process번호가 있는지 확인, 찾지 못하면 새로추가한다
	IF (SELECT COUNT(*) FROM dbo.Process WHERE Process = @Process) = 0
		INSERT INTO dbo.Process VALUES(@Process, @Name, @Work, @Type, @MachineFlag, @CurrentTime, @EventUser);
	else
		UPDATE dbo.Process
		SET [Name] = @Name,
			Work = @Work,
			[Type] = @Type,
			MachineFlag = @MachineFlag,
			EventTime = @CurrentTime,
			EventUser = @EventUser
		WHERE Process = @Process

	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Save : 저장 에러 발생[Process = %s]', 16, -1, @Process)
		return -30
	end

	return 0
END
GO
