SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Lot를 중지시켜 StopList Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.LotStop_Stop 'L23010025', 13, 1000,'중지테스트','이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[LotStop_Stop](
	 @Lot			varchar(50)
	,@Seq			smallint
	,@Alarm			varchar(50)
	,@StopReason	varchar(4000)
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@TranCounter	int
			,@Cnt			int
			,@LotStatus		varchar(50)

	SET @CurrentTime = GETDATE();
    SET @TranCounter = @@TRANCOUNT;  

	SELECT @LotStatus = LotStatus FROM dbo.Lot WITH(NOLOCK) WHERE Lot = @Lot
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Lot_StopList_Stop : Lot 지정이 잘못되었습니다.[Lot = %s]', 16, -1, @Lot)
		return -10
	end

	IF @LotStatus NOT IN ('생성','진행')
	begin
		raiserror('dbo.Lot_StopList_Stop : Lot가 중지할수 있는 상태가 아닙니다.[상태 = %s]', 16, -1, @LotStatus)
		return -20
	end

	IF NOT EXISTS (SELECT * FROM dbo.Alarm WITH(NOLOCK) WHERE Alarm = @Alarm)
	begin
		raiserror('dbo.Lot_StopList_Stop : 알람코드 지정이 잘못되었습니다.[Alarm = %s]', 16, -1, @Alarm)
		return -30
	end

	SET @Cnt = LEN(@StopReason) 
	IF @Cnt < 5
	begin
		raiserror('dbo.Lot_StopList_Stop : 중지사유는 5글자 이상지정해야 합니다.[글자수 = %d]', 16, -1, @Cnt)
		return -20
	end
	
	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		INSERT INTO dbo.LotStop (Lot,	Seq,	Alarm,	Status,	StopTime,	StopReason,	StopWorker,
				LotStatus	,ReleaseTime,	ReleaseReason,	 ReleaseWorker,	EventTime,	EventUser)  
		VALUES (@Lot, @Seq, @Alarm, '중지', @CurrentTime, @StopReason, @EventUser,
				@LotStatus, 0, '',  '', @CurrentTime, @EventUser);  

		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Lot_StopList_Stop : 저장 에러 발생[Lot = %s, Seq = %d, Alarm = %s]', 16, -1, @Lot,@Seq,@Alarm)
			return -100
		end

		UPDATE dbo.Lot
		SET LotStatus = '중지'
		WHERE Lot = @Lot
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.Lot_StopList_Stop : Lot상태변경 에러 발생[Lot = %s]', 16, -1, @Lot)
			return -110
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
