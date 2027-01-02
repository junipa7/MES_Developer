SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
-- ======================================================================

-- Author:		Seunghoon Lee

-- Create date: 2022-12-30

-- Description:	투입계획을 읽어 Lot를 생성한다

-- ======================================================================

-- EXEC dbo.Lot_Create 1, 1, 11, 2, '이승훈' 

CREATE OR ALTER PROCEDURE [dbo].[Lot_Create](

	@PlanID			smallint,

	@Factory		smallint,

	@Line			smallint,

	@MaxLotQty		smallint,		--만들 Lot 갯수

	@EventUser varchar(50) = 'SYSTEM'



)

AS

BEGIN

	SET NOCOUNT ON



	DECLARE  @CurrentTime datetime

			,@PlanTime datetime

			,@Management varchar(50)

			,@InputQty int		--투입계획량

			,@ResultQty int		-- 현재의 투입실적

			,@CurrentQty int	--현재의 투입계획대비 투입량

			,@LotSize smallint		-- 1Lot당 투입수량

			,@Routing int

			,@RoutingNo int

			,@LastRoutingNo int

			,@PlanLeadTime	int

			,@MaxLotCount smallint

			,@Return smallint

			,@Lot varchar(50)

			,@LotQty smallint

			,@CurrentProcess varchar(50);

	

	SET @CurrentTime = GETDATE()



    DECLARE @TranCounter INT;  

    SET @TranCounter = @@TRANCOUNT;  



	-- 투입계획에서 관리번호와 투입계획량을 가져온다.

	SELECT @Management = Management, @InputQty = PlanQty, @ResultQty=ResultQty

	FROM dbo.InputPlan WITH(NOLOCK)

	WHERE PlanID= @PlanID

	IF @@ROWCOUNT = 0

	begin

		raiserror('dbo.Lot_Create : PlanID 없음[PlanID = %d]', 16, -1, @PlanID)

		return -10

	end



	-- Factory정보가 기준정보에 있는지 검사한다.

	IF (SELECT COUNT(*) FROM dbo.Factory WITH(NOLOCK) WHERE Factory= @Factory) = 0

	begin

		raiserror('dbo.Lot_Create : Factory 없음[Factory = %d]', 16, -1, @Factory)

		return -20

	end



	-- Line정보가 기준정보에 있는지 검사한다.

	IF (SELECT COUNT(*) FROM dbo.Line WITH(NOLOCK) WHERE Line = @Line AND Factory = @Factory) = 0

	begin

		raiserror('dbo.Lot_Create : Line 없음[Line = %d]', 16, -1, @Line)

		return -30

	end



	--관리번호정보에서 Routing번호와 1Lot 의 수량정보를 가져온다

	SELECT @Routing = Routing, @LotSize = LotSize FROM dbo.Management WITH(NOLOCK) WHERE Management= @Management

	IF @@ROWCOUNT = 0

	begin

		raiserror('dbo.Lot_Create : 관리번호 없음[Management = %d]', 16, -1, @Management)

		return -40

	end



	--Routing 시작번호, 종료번호, 최대 Leadtime을 찾아온다

	SELECT	  @RoutingNo = MIN(RoutingNo)

			, @LastRoutingNo = MAX(RoutingNo)

			, @PlanLeadTime = MAX(PlanLeadTime)

	FROM dbo.RoutingProcess WITH(NOLOCK) WHERE Routing = @Routing

	IF @@ROWCOUNT = 0

	begin

		raiserror('dbo.Lot_Create : 1번 Routing 없음[Routing = %d, Seq = 1]', 16, -1, @Routing)

		return -50

	end



	--현재공정을 찾아온다

	SELECT @CurrentProcess = Process

	FROM dbo.RoutingProcess WITH(NOLOCK) WHERE RoutingNo = @RoutingNo



	--투입잔량을 계산한다.

	SET @CurrentQty = @InputQty - @ResultQty

	IF @CurrentQty < 1

	begin

		raiserror('dbo.Lot_Create : PlanID에 투입수량 부족[PlanID = %d, 투입잔량 = %d]]', 16, -1, @PlanID, @CurrentQty)

		return -60

	end



	-- 생성해야할 Lot수를 구한다

	SET @MaxLotCount = ROUND(@CurrentQty / @LotSize,0)

	-- 생성할 Lot수가 파라메타에 지정된 Lot수보다 많으면 지정한 수만큼만 생성한다,

	IF @MaxLotCount > @MaxLotQty

		SET @MaxLotCount = @MaxLotQty



	-- Lot완료계획은 투입시간 Routing의 최대 누적 LeadTime

	SET @PlanTime = DATEADD(minute , @PlanLeadTime , @currenttime)



	BEGIN TRY

	IF @TranCounter = 0

		BEGIN TRANSACTION





	-- Lot를 하나씩 생성한다

	WHILE @MaxLotCount >= 1

	BEGIN  

		-- LotID를 생성

		EXEC @Return = dbo.LastSerial_Create 'LOTID', @EventUser , @Lot OUT

		IF @Return < 0

		begin

			raiserror('dbo.Lot_Create호출시 LOTID 생성오류', 16, -1)

			return -100

		end



		-- 현재투입 잔량과 Lot Size수량을 비교하여 작은수량으로 반영

		IF @MaxLotCount = 1 AND @CurrentQty < @LotSize

			SET @LotQty = @CurrentQty

		ELSE

			SET @LotQty = @LotSize



		--생성된 Lot를 저장한다.

		INSERT INTO dbo.Lot (

							Lot,			Seq,			Factory,		Line,			Management,

							PlanID,			RoutingNo,		LotStatus,		StartTime,		PlanTime,

							EndTime,		InputQty,		DefectQty,		CurrentQty,		PrevProcessTime,

							EventTime,		EventUser)

					VALUES(

							@Lot,			1,				@Factory,		@Line,			@Management,

							@PlanID,		@RoutingNo,		'생성',			@CurrentTime,	@PlanTime,

							0,				@LotQty,		0,				@LotQty,		@CurrentTime,

							@CurrentTime,	@EventUser)

		IF @@ROWCOUNT = 0

		begin

			raiserror('dbo.Lot_Create : Lot 생성중 에러 발생[Lot = %s]', 16, -1, @Lot)

			return -110

		end



		--다음 Lot생성을 위해 Count를 하나 줄이고 현재의 투입계획대비 투입량도 투입된 량만큼 줄임

		SET @MaxLotCount = @MaxLotCount -1

		SET @CurrentQty = @CurrentQty - @LotQty



		

		-- 투입수량을 InputPlan에 반영

		EXEC dbo.InputPlan_ResultQty_Save @PlanID, @LotQty, @CurrentTime, @EventUser



		-- 생산에 필요한 자재를 원자재 창고에서 현장창고로 이동 시킨다.

		--PRINT 'EXEC dbo.Lot_Material_Moving ''' + @Lot + ''', ''생성'', ''%'', ''' + CAST(@CurrentTime as varchar(50)) + ''', ''' + @EventUser +''''

		EXEC dbo.Lot_Material_Moving @Lot, '생성', '%', @CurrentTime, @EventUser

	END 



	IF @TranCounter = 0

		COMMIT TRANSACTION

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
