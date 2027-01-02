SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MaterialInventory Table에 Data를 추가한다
-- ======================================================================
-- EXEC dbo.MaterialInventory_Add '100','CASE0001','정상', 10, '2023-01-01', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MaterialInventory_Add](
	 @WhereHouse	varchar(50)
	,@Material		varchar(50)
	,@Status		varchar(50)
	,@Qty			int
	,@EventTime		datetime
	,@EventUser		varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	UPDATE dbo.MaterialInventory
	SET 
		WhereHouse = @WhereHouse,
		Material = @Material,
		Status = @Status,
		Qty = Qty + @Qty,	-- 기존수량에 추가된 수량을 더해준다
		EventTime = @EventTime,
		EventUser = @EventUser
	WHERE WhereHouse = @WhereHouse 
	AND Material = @Material
	AND Status = @Status

	IF @@ROWCOUNT = 0
		INSERT INTO dbo.MaterialInventory VALUES(
				@WhereHouse	,@Material	,@Status	,@Qty	,@EventTime	,@EventUser)


	return 0
END
GO
