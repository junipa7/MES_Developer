SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호를 신규로 생성한다
-- ======================================================================
-- EXEC dbo.Management_Create 1, 1, 11, 2, '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Management_Create](
	@Product	varchar(50),
	@Routing	int,
	@Customer	varchar(50),
	@Memory		varchar(50),
	@PCB		varchar(50),
	@Lens		varchar(50),
	@Battery	varchar(50),
	@CPU		varchar(50),
	@Screen		varchar(50),
	@LotSize	smallint,
	@EventTime	datetime,
	@EventUser	varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @TranCounter	int
			,@Management	varchar(50)
			,@Return smallint
	
    SET @TranCounter = @@TRANCOUNT;  

	-- 관리번호를 생성
	EXEC @Return = dbo.LastSerial_Create 'MANAGEMENTID', @EventUser , @Management OUT
	IF @Return < 0
	begin
		raiserror('dbo.Management_Create : dbo.LastSerial_Create 호출시 관리번호 생성오류', 16, -1)
		return -100
	end

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		--생성된 Lot를 저장한다.
		INSERT INTO dbo.Management
					( Management,	Name,		Routing,	Customer,	Memory
					, PCB,			Lens,		Battery,	CPU,		Screen
					, LotSize,		EventTime,	EventUser)
			VALUES(	  @Management,	@Product,	@Routing,	@Customer,	@Memory
					, @PCB,			@Lens,		@Battery,	@CPU,		@Screen
					, @LotSize,		@EventTime,	@EventUser)
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Management_Create : 관리번호 저장중 에러 발생[Management = %s]', 16, -1, @Management)
			return -110
		end

		--자재코드를 저장.
		INSERT INTO dbo.Material (Material,	[Name],	[Type],	EventTime,	EventUser)
					VALUES(@Management,	@Product,	'FERT',	@EventTime,	@EventUser)
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Management_Create : 자재코드를 저장중 에러 발생[Material = %s]', 16, -1, @Management)
			return -120
		end

		IF @TranCounter = 0
			COMMIT TRANSACTION
		return 0

	END TRY
	BEGIN CATCH
		DECLARE @ErrorMessage NVARCHAR(4000);
		DECLARE @ErrorSeverity INT;
		DECLARE @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
