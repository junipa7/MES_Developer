SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	DefectResult Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.DefectResult_Save 'L23010024', 2, '1001,22;1002,11', GETDATE(), '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[DefectResult_Save](
		@Lot		varchar(50)
      ,@Seq			smallint
      ,@DefectInfo	varchar(8000)
      ,@EventTime	datetime
      ,@EventUser	varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @defectList table(
			Defect			varchar(50),
			Qty				int
			)

	--불량 입력공정이 아니면 공백이 넘어옮
	if @DefectInfo <> ''
	begin

		--문자열 불량정보를 테이블형태로 변환하여 임시테이블로 저장
		INSERT INTO @defectList
		SELECT SUBSTRING(value, 1, CHARINDEX(',', value)-1) AS Defect
			,CAST(SUBSTRING(value, CHARINDEX(',', value) + 1, LEN(value)) as int) AS Qty
		FROM STRING_SPLIT(@DefectInfo, ';') 

		--불량수량이 0이면 저장하지 않음
		INSERT INTO dbo.DefectResult
		SELECT @Lot, @Seq, Defect, Qty, @EventTime, @EventUser
		FROM @DefectList
		WHERE Qty > 0
	end

	return 0

END
GO
