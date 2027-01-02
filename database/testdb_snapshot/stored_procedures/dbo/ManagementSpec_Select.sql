SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	ManagementSpecSpec Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.ManagementSpec_Select 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[ManagementSpec_Select](
	@Management	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	EXEC dbo.Management_Lengthwise @Management

	if exists (SELECT * FROM dbo.ManagementSpec WITH(NOLOCK) WHERE Management = @Management)
		SELECT ms.Management, ms.Process, p.Name as ProcName, ms.Spec, s.Name, s.Type, s.Combo, ms.value, ms.min, ms.max, ms.EventTime, ms.EventUser
		FROM dbo.ManagementSpec ms WITH(NOLOCK)
			JOIN dbo.Process p WITH(NOLOCK) ON p.Process = ms.Process
			JOIN dbo.Spec s WITH(NOLOCK) ON s.Spec = ms.Spec
		WHERE ms.Management = @Management
	else
		SELECT @Management as Management, 0 as Process, null as ProcName, s.Spec, s.Name, S.Type, s.Combo, Null as Value, Null as Min, Null As Max, getdate() as EventTime, 'System' as EventUser
		FROM dbo.Spec s



	return 0
END
GO
