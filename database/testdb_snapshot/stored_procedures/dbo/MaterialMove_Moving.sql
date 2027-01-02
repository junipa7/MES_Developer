SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MaterialMove Table에 Data를 추가한다
-- ======================================================================
-- EXEC dbo.MaterialMove_Moving 'CASE0001', 1, 'WH100', '정상', 'WH111', '정상', '2023-01-01', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MaterialMove_Moving](
	 @Material		varchar(50)
	,@Qty			int
	,@WhereHouse	varchar(50)
	,@Status		varchar(50)
	,@MoveHouse		varchar(50)
	,@MoveStatus	varchar(50)
	,@EventTime		datetime
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @TranCounter	int
			,@MinusQty		int
			,@PrevQty		int

    SET @TranCounter = @@TRANCOUNT;  

--PRINT '---------------- SQL Scripting -------------------'
--PRINT 'EXEC dbo.MaterialMove_Moving ''' + @Material + ''', '+ CAST(@Qty as varchar(50)) + ',''' + @WhereHouse + ''', ''' + @Status + ''', ''' + @MoveHouse + ''', ''' + @MoveStatus + ''', ''' + CONVERT(varchar(50), @EventTime, 21)+ ''', ''' + @EventUser + ''''


	--자재입고는 이동정 창고지정이 없음.
	IF @WhereHouse <> ''
	begin
		IF NOT EXISTS(SELECT * FROM dbo.WhereHouse WITH(NOLOCK) WHERE WhereHouse = @WhereHouse)
		begin
			raiserror('dbo.MaterialMove_Moving : 이동전 창고(%s) 정보가 없습니다.', 16, -1, @WhereHouse)
			return -10
		end
	end

	IF NOT EXISTS(SELECT * FROM dbo.WhereHouse WITH(NOLOCK) WHERE WhereHouse = @MoveHouse)
	begin
		raiserror('dbo.MaterialMove_Moving : 이동후 창고(%s) 정보가 없습니다.', 16, -1, @MoveHouse)
		return -20
	end

	IF NOT EXISTS(SELECT * FROM dbo.Code WITH(NOLOCK) WHERE KeyID = 'MaterialMove.Status' AND [Name] = @Status)
	begin
		raiserror('dbo.MaterialMove_Moving : dbo.Code 테이블에 이동전 상태정보(%s)가 없습니다.', 16, -1, @Status)
		return -30
	end

	IF NOT EXISTS(SELECT * FROM dbo.Code WITH(NOLOCK) WHERE KeyID = 'MaterialMove.Status' AND [Name] = @MoveStatus)
	begin
		raiserror('dbo.MaterialMove_Moving : dbo.Code 테이블에 이동후 상태정보(%s)가 없습니다.', 16, -1, @MoveStatus)
		return -40
	end

	--신규입고는 이동전 수량검사 제외
	--실적취소의 경우에도 수량검사 제외
	--실적에 의한 자재소진은 재고가 없어도 Minus수량으로 남겨서 향후 자재가 입고되면 소진되어야 하기 때문에 검사 제외
	IF @Status in ('정상','폐기')       -- not in ('입고','취소','소진')
	begin
		--이동전 수량이 있는지 검사
		SELECT @PrevQty = ISNULL(Qty, 0)
		FROM dbo.MaterialInventory WITH(NOLOCK)
		WHERE WhereHouse = @WhereHouse
		AND Material = @Material
		AND Status = @Status

		IF @PrevQty < @Qty
		begin
			raiserror('dbo.MaterialMove_Moving : %s 창고에 %s 재고가 %d보다 작습니다.', 16, -1, @WhereHouse, @Material, @Qty)
			return -50
		end
	end


	SET @MinusQty = @Qty * -1

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION

		INSERT INTO dbo.MaterialMove (MoveTime	,Material		,Qty		,WhereHouse		,[Status]
									,MoveHouse	,MoveStatus		,EventTime	,EventUser)
							VALUES(@EventTime	,@Material		,@Qty		,@WhereHouse	,@Status
									,@MoveHouse	,@MoveStatus	,@EventTime	,@EventUser)
		--SET @MoveID = @@IDENTITY 


		IF @Status in ('정상','폐기')
			--이동전 창고의 재고를 감소시킨다.
			EXEC dbo.MaterialInventory_Add @WhereHouse, @Material, @Status, @MinusQty, @EventTime, @EventUser

		-- 이동후 상태가 소진은 공정실적 입력으로 사용완료이므로 증가시키지 않는다.
		IF @MoveStatus <> '소진'
			--이동후 창고의 재고를 증가시킨다.
			EXEC dbo.MaterialInventory_Add @MoveHouse, @Material, @MoveStatus, @Qty, @EventTime, @EventUser 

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
