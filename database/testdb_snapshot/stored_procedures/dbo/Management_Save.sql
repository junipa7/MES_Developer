SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Management Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.Management_Save 10,'투입','시작/완료','작업공정', 'N', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Management_Save](
	@Management varchar(50),
	@Name varchar(50),
	@Routing int,
	@Customer varchar(50),
	@Memory varchar(50),
	@PCB varchar(50),
	@Lens varchar(50),
	@Battery varchar(50),
	@CPU varchar(50),
	@Screen varchar(50),
	@LotSize smallint,
	@EventTime as datetime,	--Sheet에서 전달 받기는 하지만 사용하지 않음.
	@EventUser varchar(50) = 'SYSTEM'
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime
	SET @CurrentTime = GETDATE()

	--SELECT Code FROM dbo.Code WHERE keyID = 'Management.Work' AND [name] = @Work
	--IF @@ROWCOUNT = 0
	--begin
	--	raiserror('dbo.Management_Save : Work 지정 오류[Work = %s]', 16, -1, @Work)
	--	return -10
	--end

	--SELECT Code FROM dbo.Code WHERE keyID = 'Management.Type' AND [name] = @Type
	--IF @@ROWCOUNT = 0
	--begin
	--	raiserror('dbo.Management_Save : Type 지정 오류[Type = %s]', 16, -1, @Type)
	--	return -20
	--end

	IF @Name = ''
	begin
		raiserror('dbo.Management_Create : 제품명이 지정 않됨.[Product = %s]', 16, -1, @Name)
		return -10
	end

	-- Routing번호가 존재하는지 검사
	IF NOT EXISTS(SELECT * FROM dbo.Routing WITH(NOLOCK) WHERE Routing= @Routing)
	begin
		raiserror('dbo.Management_Create : ROUTING번호 없음[Routing = %d]', 16, -1, @Routing)
		return -20
	end

	IF @Customer = ''
	begin
		raiserror('dbo.Management_Create : 고객명을 공백으로 지정할수 없습니다.', 16, -1)
		return -30
	end

	IF @LotSize > 1000
	begin
		raiserror('dbo.Management_Create : Lot Size는 1000 이하로 지정해야 합니다.[LotSize = %d]', 16, -1, @LotSize)
		return -40
	end

	-- 이미 Management번호가 있는지 확인, 찾지 못하면 새로추가한다
	IF NOT EXISTS (SELECT * FROM dbo.Management WHERE Management = @Management)
		EXEC dbo.Management_Create @Name, @Routing, @Customer, @Memory, @PCB, @Lens, @Battery, @CPU, @Screen, @LotSize, @EventTime, @EventUser
	else
		UPDATE dbo.Management
		SET [Name] = @Name,
			Routing = @Routing,
			Customer = @Customer,
			Memory = @Memory,
			PCB = @PCB,
			Lens = @Lens,
			Battery = @Battery,
			CPU = @CPU,
			Screen = @Screen,
			LotSize = @LotSize,
			EventTime = @CurrentTime,
			EventUser = @EventUser
		WHERE Management = @Management

	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Management_Save : 저장 에러 발생[Management = %s]', 16, -1, @Management)
		return -30
	end

	return 0
END
GO
