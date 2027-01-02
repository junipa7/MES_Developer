SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO






-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	MachineStop Table에 Data를 조회한다
-- ======================================================================
-- EXEC dbo.MachineStop_Select 'M0001'
CREATE OR ALTER PROCEDURE [dbo].[MachineStop_Select](
	@Machine	 varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	EXEC dbo.Machine_Lengthwise @Machine

	SELECT *
	FROM dbo.MachineStop s WITH(NOLOCK)
		--LEFT JOIN Alarm a WITH(NOLOCK) ON a.Alarm = s.Alarm
	WHERE s.Machine = @Machine
	

	return 0
END
GO
