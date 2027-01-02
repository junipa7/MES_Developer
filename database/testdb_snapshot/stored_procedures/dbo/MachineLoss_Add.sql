SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MachineLoss Table에 Data를 추가한다
-- ======================================================================
-- EXEC dbo.MachineLoss_Add 'M0001','RUN', 10, '2023-01-01', '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[MachineLoss_Add](
	 @Machine	varchar(50)
	,@Loss		varchar(50)
	,@LossTime	int
	,@EventTime	datetime
	,@EventUser	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @SumDate		date

	SET @SumDate =  CAST(@EventTime as date)

	IF NOT EXISTS (SELECT * FROM dbo.Code WITH(NOLOCK) WHERE KeyID = 'MachineLoss.Loss' AND Name = @Loss)
	IF @@ROWCOUNT = 0
	begin
		raiserror('dbo.MachineLoss_Add : Code테이블에 정의되지 않응 Loss(%s)입니다.', 16, -1, @Loss)
		return -10
	end


	UPDATE dbo.MachineLoss
	SET 
		LossTime = LossTime + @LossTime,	-- 기존시간에 추가된 시간을 더해준다
		EventTime = @EventTime,
		EventUser = @EventUser
	WHERE SumDate = @SumDate 
	AND Machine = @Machine
	AND Loss = @Loss

	IF @@ROWCOUNT = 0
		INSERT INTO dbo.MachineLoss VALUES(
				@SumDate	,@Machine	,@Loss	,@LossTime	,@EventTime	,@EventUser)


	return 0
END
GO
