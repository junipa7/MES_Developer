SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO




-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ProcessResult Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.ProcessResult_Employee '2023-01-01', '2023-03-01'
CREATE OR ALTER PROCEDURE [dbo].[ProcessResult_Employee](
	@StartDate	datetime
	,@EndDate	datetime
)
AS
BEGIN
	SET NOCOUNT ON


	SELECT ISNULL(EventUser, '전체합계') as EventUser
		, ISNULL(CAST(Process as varchar(50)), '인별합계') as Process
		, sum(datediff(MINUTE, InputTime, FinishTime)) as WorkTime
		, sum(InputQty) as InputQty
		, sum(DefectQty) as DefectQty
		, sum(ResultQty) as ResultQty
		, sum(Case When StopTime = 0 then 0 else 1 end) as StopCount
	FROM MESDB.dbo.ProcessResult
	WHERE Work = '완료'
	AND FinishTime between @StartDate and @EndDate
	GROUP BY ROLLUP(EventUser, Process)
	

	return 0
END
GO
