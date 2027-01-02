SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO


-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MaterialMove Table에 Data를 추가한다
-- ======================================================================
-- EXEC dbo.MaterialMove_Moving2 'CASE0001', 1, 'WH111', '정상', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MaterialMove_Moving2](
	 @Material		varchar(50)
	,@Qty			int
	,@MoveHouse		varchar(50)
	,@MoveStatus	varchar(50)
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @CurrentTime	datetime
			,@WhereHouse	varchar(50)

	SET @CurrentTime = GETDATE()

--PRINT '---------------- SQL Scripting -------------------'
--PRINT 'EXEC dbo.MaterialMove_Moving2 ''' + @Material + ''', '+ CAST(@Qty as varchar(50)) + ',''' + @MoveHouse + ''', ''' + @MoveStatus + ''', ''' + CONVERT(varchar(50), @EventTime, 21)+ ''', ''' + @EventUser + ''''

	--원자재 창고를 찾아온다
	SELECT TOP 1 @WhereHouse = WhereHouse
	FROM dbo.WhereHouse
	WHERE Line = 0
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.MaterialMove_Moving2 : %s의 원자재 창고가 없습니다.', 16, -1, @MoveHouse)
		return -10
	end

	EXEC dbo.MaterialMove_Moving @Material, @Qty, @WhereHouse, @MoveStatus, @MoveHouse, @MoveStatus, @CurrentTime, @EventUser

	return 0
END
GO
