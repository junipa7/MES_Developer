SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	LOT투입시 생산에 필요한 자재를 생산에 필요한 수량만큼
--				원자재 창고에서 현장창고로 이동시킨다.
-- ======================================================================
-- EXEC dbo.Lot_Material_Moving 'L23010001', '정상', '%', '2023-01-01', '이승훈' 
-- EXEC dbo.Lot_Material_Moving 'L23010001', '취소', '%', '2023-01-01', '이승훈' 
-- EXEC dbo.Lot_Material_Moving 'L23010001', '정상', '10', '2023-01-01', '이승훈' 
-- EXEC dbo.Lot_Material_Moving 'L23010001', '취소', '10', '2023-01-01', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Lot_Material_Moving](
	 @Lot			varchar(50)
	,@LotStatus		varchar(50)
	,@Process		varchar(50)
	,@EventTime		datetime
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON;

	DECLARE	 @TranCounter	int
			,@Management	varchar(50)
			,@Factory		smallint
			,@Line			smallint
			,@Material		varchar(50)
			,@WhereHouse	varchar(50)
			,@MoveHouse		varchar(50)
			,@MoveQty		int;

    SET @TranCounter = @@TRANCOUNT;  

	--Lot 정보에서 관리번호를 가져온다
	SELECT	 @MoveQty		= InputQty
			,@Management	= Management
			,@Factory		= Factory
			,@Line			= Line
	FROM dbo.Lot WITH(NOLOCK)
	WHERE Lot = @Lot
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.InputPlan_Material_Moving : Lot 없음[Lot = %s]', 16, -1, @Lot)
		return -10
	end

	IF @LotStatus = '취소'
	begin
		SELECT TOP 1 @MoveHouse = WhereHouse FROM dbo.WhereHouse WITH(NOLOCK) WHERE Factory = 0 -- '원자재창고'
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.InputPlan_Material_Moving : %d 공장에 지정된 원자재 창고가 없음', 16, -1, @Factory)
			return -20
		end

		SELECT @WhereHouse = WhereHouse FROM dbo.WhereHouse WITH(NOLOCK)
		WHERE [Type] = '현장창고' AND Factory = @Factory AND Line = @Line
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.InputPlan_Material_Moving : %d 공장의 %d 라인에 지정된 현장 창고가 없음', 16, -1, @Factory, @Line)
			return -30
		end
	end
	ELSE
	begin
		SELECT TOP 1 @WhereHouse = WhereHouse FROM dbo.WhereHouse WITH(NOLOCK) WHERE Factory = 0 --'원자재창고'
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.InputPlan_Material_Moving : %d 공장에 지정된 원자재 창고가 없음', 16, -1, @Factory)
			return -20
		end

		SELECT @MoveHouse = WhereHouse FROM dbo.WhereHouse WITH(NOLOCK)
		WHERE [Type] = '현장창고' AND Factory = @Factory AND Line = @Line
		IF @@ROWCOUNT = 0
		begin
			raiserror('dbo.InputPlan_Material_Moving : %d 공장의 %d 라인에 지정된 현장 창고가 없음', 16, -1, @Factory, @Line)
			return -30
		end
	end

	DECLARE Material_Cursor CURSOR FOR   
		SELECT a.Material, a.Qty * @MoveQty as MoveQty
		FROM dbo.BillOfMaterial a
			JOIN dbo.Material b on b.Material = a.Material AND b.Type = 'ROH'
		WHERE Management = @Management
		AND a.Process Like @Process;  
  
	OPEN Material_Cursor  
  
	FETCH NEXT FROM Material_Cursor INTO @Material, @MoveQty

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION
  
		WHILE @@FETCH_STATUS = 0  
		BEGIN  
			--정상인 상태의 자재만 이동
			EXEC dbo.MaterialMove_Moving @Material, @MoveQty, @WhereHouse, '정상', @MoveHouse, '정상', @EventTime, @EventUser

			FETCH NEXT FROM Material_Cursor INTO @Material, @MoveQty
		END   
		CLOSE Material_Cursor;  
		DEALLOCATE Material_Cursor;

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

		CLOSE Material_Cursor;  
		DEALLOCATE Material_Cursor;

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;
END
GO
