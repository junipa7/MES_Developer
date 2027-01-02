SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	원자재 창고에 재고를 생성시킵니다.
-- ======================================================================
-- EXEC dbo.MaterialInventory_Create '100', 'CASE0001', '정상', 11, '이승훈'
CREATE OR ALTER PROCEDURE [dbo].[MaterialInventory_Create](
	@WhereHouse		varchar(50),
	@Material		varchar(50),
	@Status			varchar(50),
	@Qty			int,
	@EventUser		varchar(50) = 'SYSTEM'

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime	datetime
	DECLARE @HouseType		varchar(50)
	DECLARE @Return smallint

	SET @CurrentTime = GETDATE()


	SELECT @HouseType = Type FROM dbo.WhereHouse WITH(NOLOCK) WHERE WhereHouse = @WhereHouse
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.MaterialInventory_Create : WhereHouse정보 없음[WhereHouse = %s]', 16, -1, @WhereHouse)
		return -10
	end
	IF @HouseType <> '원자재창고'
	begin
		raiserror('dbo.MaterialInventory_Create : 자재 생성은 원자재 창도에서만 가능[Type = %s]', 16, -1, @HouseType)
		return -20
	end
	
	IF NOT EXISTS(SELECT * FROM dbo.Material WITH(NOLOCK) WHERE Material = @Material)
	begin
		raiserror('dbo.MaterialInventory_Create : 자재정보 없음[Material = %s]', 16, -1, @Material)
		return -30
	end

	IF NOT EXISTS(SELECT * FROM dbo.Code WITH(NOLOCK) WHERE KeyID = 'MaterialInventory.Status' AND Name = @Status)
	begin
		raiserror('dbo.MaterialInventory_Create : 자재상태 정보 없음[Status = %s]', 16, -1, @Status)
		return -40
	end


	EXEC dbo.MaterialMove_Moving @Material, @Qty, '', '입고', @WhereHouse, @Status, @CurrentTime, @EventUser 

	return 0

END
GO
