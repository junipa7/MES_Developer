SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	UpgradeMaster Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.UpgradeMaster_Save 'xxxx', 'Test', 'aaaabbbbccccddddeeee', '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[UpgradeMaster_Save](
	  @FileName		varchar(50)
	, @Type			varchar(50)
	, @TextData		varchar(MAX)
	, @EventUser	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE	  @CurrentTime	datetime
			, @TranCounter	int
			, @FileID		int
			, @Version		smallint
			, @HistoryID	int
			, @IsUse		char(1);


	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;  

	BEGIN TRY
	IF @TranCounter = 0
		BEGIN TRANSACTION

		SELECT @FileID = FileID, @HistoryID = HistoryID FROM dbo.UpgradeMaster WITH(NOLOCK) WHERE FileName = @FileName AND Type = @Type
		IF @@ROWCOUNT = 0
		begin
			INSERT INTO dbo.UpgradeMaster (	FileName,	Type,	HistoryID,	IsUse,	EventDate,		EventUser)
									VALUES(	@FileName,	@Type,	0,			'Y',	@CurrentTime,	@EventUser	)

			SET @FileID = @@IDENTITY

			INSERT INTO dbo.UpgradeHistory	(	FileID,	Version,	Data,		EventDate,		EventUser)
									VALUES(	@FileID,	1,			@TextData,	@CurrentTime,	@EventUser	)

			SET @HistoryID = @@IDENTITY

		end
		ELSE
		begin
			SELECT @Version = Version+1 FROM dbo.UpgradeHistory WITH(NOLOCK) WHERE HistoryID = @HistoryID AND Data <> @TextData
			IF @@ROWCOUNT = 0
			begin
				--변경된 내용이 없으면 바로 종료
				IF @TranCounter = 0
					ROLLBACK TRANSACTION
				return 0
			end

			INSERT INTO dbo.UpgradeHistory	(	FileID,	Version,	Data,	EventDate,		EventUser)
									VALUES(	@FileID,	@Version,	@TextData,	@CurrentTime,	@EventUser	)

			SET @HistoryID = @@IDENTITY

		end

		UPDATE dbo.UpgradeMaster
		SET HistoryID = @HistoryID
		WHERE FileName = @FileName
		AND Type = @Type
		IF @@ROWCOUNT = 0
			raiserror('dbo.UpgradeMaster_Save : %s 에서 변경된 내용이 없습니다.', 16, -1, @FileName)

		IF @TranCounter = 0
			COMMIT TRANSACTION
		return 0

	END TRY
	BEGIN CATCH
		Declare @ErrorMessage NVARCHAR(4000);
		Declare @ErrorSeverity INT;
		Declare @ErrorState INT;

		SELECT @ErrorMessage = ERROR_MESSAGE(), @ErrorSeverity = ERROR_SEVERITY(), @ErrorState = ERROR_STATE();

		IF @TranCounter = 0
			ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
