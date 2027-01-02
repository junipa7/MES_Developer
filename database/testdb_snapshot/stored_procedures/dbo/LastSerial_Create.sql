SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	LastSerial Table을 통하여 LOT번호/관리번호등을 생성
-- ======================================================================
/*
DECLARE @x varchar(50)
EXEC dbo.LastSerial_Create 'LOTID', '이승훈' , @x OUT
SELECT @x

DECLARE @x varchar(50)
EXEC dbo.LastSerial_Create 'MANAGEMENTID', '이승훈' , @x OUT
SELECT @x
*/
CREATE OR ALTER PROCEDURE [dbo].[LastSerial_Create](
	@TargetName		varchar(50),
	@EventUser		varchar(50) = 'SYSTEM',
	@Lot			varchar(50) out

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime
	DECLARE @FirstString varchar(50)
	DECLARE @YearMonth varchar(50)
	DECLARE @MaxSerial smallint
	DECLARE @OldSerial smallint

	SET @CurrentTime = GETDATE()
	SET @YearMonth = LEFT(CONVERT(NVARCHAR, @CurrentTime, 112)	,6)

	DECLARE @TranCounter INT;  
    SET @TranCounter = @@TRANCOUNT;  

	IF @TargetName = 'LOTID'
		SET @FirstString = 'L'+ RIGHT(@YearMonth,4)
	else IF @TargetName = 'MANAGEMENTID'
		SET @FirstString = 'HP'+ RIGHT(@YearMonth,4)
	else
		begin
			raiserror('dbo.CreateLastSerial : 잘못된 TargetName[TargetName = %s]', 16, -1, @TargetName)
			return -10
		end
	BEGIN TRY
	IF @TranCounter = 0
		BEGIN TRANSACTION

		-- 이미 사용된 최대 시리얼번호를 찾아온다. WITH(NOLOCK) 사용금지
		SELECT @OldSerial = MaxSerial
		FROM dbo.LastSerial
		WHERE YearMonth = @YearMonth
		AND SerialType = @TargetName
	
		--찾지 못하면 새로추가한다
		IF @@ROWCOUNT = 0
			SET @MaxSerial = 1
		else
			SET @MaxSerial = @OldSerial + 1

		IF @MaxSerial = 1
			INSERT INTO dbo.LastSerial VALUES(@YearMonth, @TargetName, @MaxSerial, @CurrentTime, @EventUser);
		else
			UPDATE dbo.LastSerial
			SET MaxSerial = @MaxSerial,
				EventTime = @CurrentTime,
				EventUser = @EventUser
			WHERE YearMonth = @YearMonth
			AND SerialType = @TargetName
			AND MaxSerial = @OldSerial

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.CreateLastSerial : 저장 에러 발생[YearMonth = %s, SerialType = %s, MaxSerial = %d]', 16, -1, @YearMonth, @TargetName, @MaxSerial)
			return -20
		end

	IF @TranCounter = 0
		COMMIT TRANSACTION

	SET @Lot = @FirstString + RIGHT('0000'+CAST(@MaxSerial as varchar(50)),4)
	return 0

	END TRY
	BEGIN CATCH
		DECLARE @ErrorMessage NVARCHAR(4000);
		DECLARE @ErrorSeverity INT;
		DECLARE @ErrorState INT;

		SELECT
			@ErrorMessage = ERROR_MESSAGE(),
			@ErrorSeverity = ERROR_SEVERITY(),
			@ErrorState = ERROR_STATE();

	IF @TranCounter = 0
		ROLLBACK TRANSACTION

		RAISERROR (@ErrorMessage,
					@ErrorSeverity,
					@ErrorState
					);
		return -999
	END CATCH;
END
GO
