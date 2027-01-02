SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	LOT 생산실적 완료시에 해당 공정의 자재를 소진 시킨다.
--				자재가 없어도 minus로 소진하고 향휴 Backlog처리 하도록 한다.
-- ======================================================================
-- EXEC dbo.Process_Material_Moving 'L23010025', 1, '소진', '2023-01-01', '이승훈' 
-- EXEC dbo.Process_Material_Moving 'L23010025', 1, '취소', '2023-01-01', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[Process_Material_Moving](
	 @Lot			varchar(50)
	,@Seq			smallint
	,@Action		varchar(50)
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
			,@Process		smallint
			,@Material		varchar(50)
			,@WhereHouse	varchar(50)
			,@MoveHouse		varchar(50)
			,@Status		varchar(50)
			,@MoveStatus	varchar(50)
			,@MoveQty		int;

    SET @TranCounter = @@TRANCOUNT;  

	--Lot 정보에서 관리번호를 가져온다
	SELECT	 @Management = Management
			,@Factory = Factory
			,@Line = Line
	FROM dbo.Lot WITH(NOLOCK)
	WHERE Lot = @Lot
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Material_Moving : Lot 없음[Lot = %s]', 16, -1, @Lot)
		return -10
	end

	SELECT	 @MoveQty = InputQty
			,@Process = Process
	FROM dbo.ProcessResult WITH(NOLOCK)
	WHERE Lot = @Lot
	AND Seq = @Seq
	AND Work = '완료'
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Material_Moving : ProcessResult실적 없음[Lot = %s, Seq = %d, Work = 완료]', 16, -1, @Lot, @Seq)
		return -10
	end

	SELECT @MoveHouse = WhereHouse FROM dbo.WhereHouse WITH(NOLOCK) WHERE [Type] = '현장창고' AND Factory = @Factory AND Line = @Line
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.Process_Material_Moving : %d 공장의 %d 라인에 지정된 현장 창고가 없음', 16, -1, @Factory, @Line)
		return -30
	end


	IF @Action = '소진'
	begin
		SET @Status = '정상'
		SET @MoveStatus = '소진'
		SET @WhereHouse = @MoveHouse
	end
	ELSE IF @Action = '취소'
	begin
		SET @Status = '취소'
		SET @MoveStatus = '정상'
		SET @WhereHouse = @MoveHouse
	end
	ELSE
	begin
		raiserror('dbo.Process_Material_Moving : Action(%s)의 지정이 잘못되었습니다.', 16, -1, @Status)
		return -30
	end

	DECLARE Process_Material_Cursor CURSOR FOR   
		SELECT a.Material, a.Qty * @MoveQty as MoveQty
		FROM dbo.BillOfMaterial a
			JOIN dbo.Material b on b.Material = a.Material AND b.Type = 'ROH'
		WHERE a.Management = @Management
		AND a.Process = @Process ;  
  
	OPEN Process_Material_Cursor  
  
	FETCH NEXT FROM Process_Material_Cursor INTO @Material, @MoveQty

	BEGIN TRY
		IF @TranCounter = 0
			BEGIN TRANSACTION
  
		WHILE @@FETCH_STATUS = 0  
		BEGIN 
			--정상인 상태의 자재만 이동
			EXEC dbo.MaterialMove_Moving @Material, @MoveQty, @MoveHouse, @Status, @MoveHouse, @MoveStatus, @EventTime, @EventUser



			FETCH NEXT FROM Process_Material_Cursor INTO @Material, @MoveQty
		END   
		CLOSE Process_Material_Cursor;  
		DEALLOCATE Process_Material_Cursor;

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

		CLOSE Process_Material_Cursor;  
		DEALLOCATE Process_Material_Cursor;

		RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
		return -999
	END CATCH;

END
GO
