SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	LotStop Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.LotStop_Select 'L23010025'
CREATE OR ALTER PROCEDURE [dbo].[LotStop_Select](
	@Lot	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON
	DECLARE @CurrentProcess smallint

	EXEC dbo.Lot_Info_Lengthwise @Lot, @CurrentProcess OUTPUT

	SELECT
		s.StopID
		,s.Lot
		,s.Seq
		,s.Alarm
		,a.[Name]
		,s.[Status]
		,s.StopTime
		,s.StopReason
		,s.StopWorker
		,s.ReleaseTime
		,s.ReleaseReason
		,s.ReleaseWorker
		,s.EventTime
		,s.EventUser
	FROM dbo.LotStop s WITH(NOLOCK)
		LEFT JOIN Alarm a WITH(NOLOCK) ON a.Alarm = s.Alarm
	WHERE s.Lot = @Lot
	

	return 0
END
GO
