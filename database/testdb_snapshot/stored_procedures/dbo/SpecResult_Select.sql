SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	관리번호 SPEC을 조회합니다.
-- ======================================================================
-- EXEC dbo.SpecResult_Select 'HP22120001', 'L23010025', 40, 11
CREATE OR ALTER PROCEDURE [dbo].[SpecResult_Select](
	@Lot		varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentProcess smallint

	EXEC dbo.Lot_Info_Lengthwise @Lot, @CurrentProcess OUTPUT


	SELECT p.RoutingNo, p.Process, m.Spec, s.Name, s.Type, m.Value, m.Min, m.Max, s.Combo, r.Result, r.Judgment, r.EventTime, r.EventUser
	FROM dbo.Lot l WITH(NOLOCK)
		JOIN dbo.RoutingProcess p ON p.RoutingNo = l.RoutingNo
		JOIN ManagementSpec m ON m.Management = l.Management AND m.Process = p.Process
		JOIN dbo.Spec s ON s.Spec = m.Spec
		LEFT JOIN dbo.SpecResult r ON r.Lot = l.Lot AND r.Seq = l.Seq AND r.Spec = m.Spec 
	WHERE l.Lot = @Lot


	--SELECT pr.seq, pr.Process, ms.Spec, s.Name, s.Type, ms.Value, ms.Min, ms.Max, s.Combo, r.Result, r.Judgment, r.EventTime, r.EventUser
	--FROM dbo.Lot l WITH(NOLOCK)
	--	JOIN dbo.ProcessResult pr ON pr.Lot = l.Lot
	--	JOIN dbo.SpecResult r ON r.Lot = l.Lot AND r.Seq = pr.Seq --AND r.Spec = m.Spec 
	--	JOIN ManagementSpec ms ON ms.Management = l.Management AND ms.Process = pr.Process
	--	JOIN dbo.Spec s ON s.Spec = ms.Spec
	--WHERE l.Lot = @Lot

	--UNION ALL

	--SELECT p.RoutingNo, p.Process, ms.Spec, s.Name, s.Type, ms.Value, ms.Min, ms.Max, s.Combo, '' as Result, '' as Judgment, 0 as EventTime, '' as EventUser
	--FROM dbo.Lot l WITH(NOLOCK)
	--	JOIN Management m ON m.Management = l.Management
	--	JOIN dbo.RoutingProcess p ON p.Routing = m.Routing AND p.RoutingNo >= l.RoutingNo
	--	JOIN ManagementSpec ms ON ms.Management = m.Management AND ms.Process = p.Process
	--	JOIN dbo.Spec s ON s.Spec = ms.Spec
	--WHERE l.Lot = @Lot
		
	return 0
END
GO
