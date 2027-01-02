SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ManagementSpec Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.ManagementSpec_Save 10,'투입','시작/완료','작업공정', 'N', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[ManagementSpec_Save](
	@Management varchar(50),
	@Process smallint,
	@ProcName varchar(50),	--Sheet에서 전달 받기는 하지만 사용하지 않음.
	@Spec smallint,
	@Name varchar(50),	--Sheet에서 전달 받기는 하지만 사용하지 않음.
	@Type varchar(50),
	@Combo varchar(50),
	@Value varchar(50),
	@Min varchar(50),
	@Max varchar(50),
	@EventTime as datetime,	--Sheet에서 전달 받기는 하지만 사용하지 않음.
	@EventUser varchar(50) = 'SYSTEM'
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime
	SET @CurrentTime = GETDATE()

	IF NOT EXISTS(SELECT * FROM dbo.Management WITH(NOLOCK) WHERE Management= @Management)
	begin
		raiserror('dbo.ManagementSpec_Create : 관리번호 지정이 잘못됨.[Management = %s]', 16, -1, @Management)
		return -10
	end

	IF NOT EXISTS(SELECT * FROM dbo.Process WITH(NOLOCK) WHERE Process= @Process)
	begin
		raiserror('dbo.ManagementSpec_Create : 관리번호 지정이 잘못됨.[Management = %d]', 16, -1, @Process)
		return -20
	end

	IF NOT EXISTS(SELECT * FROM dbo.Spec WITH(NOLOCK) WHERE Spec= @Spec)
	begin
		raiserror('dbo.ManagementSpec_Create : Spec 코드 지정이 잘못됨.[Management = %d]', 16, -1, @Spec)
		return -30
	end


	-- 이미 ManagementSpec번호가 있는지 확인, 찾지 못하면 새로추가한다
	IF NOT EXISTS (SELECT * FROM dbo.ManagementSpec WHERE Management = @Management AND Process = @Process AND Spec = @Spec)
		INSERT INTO dbo.ManagementSpec VALUES(@Management, @Process, @Spec, @Value, @Min, @Max, @CurrentTime, @EventUser)
	else
		UPDATE dbo.ManagementSpec
		SET Value = @Value,
			Min = @Min,
			Max = @Max,
			EventTime = @CurrentTime,
			EventUser = @EventUser
		WHERE Management = @Management
		AND Process = @Process
		AND Spec = @Spec

	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.ManagementSpec_Save : 저장 에러 발생[Management = %s, Process = %d, Spec = %d]', 16, -1, @Management, @Process, @Spec)
		return -40
	end

	return 0
END
GO
