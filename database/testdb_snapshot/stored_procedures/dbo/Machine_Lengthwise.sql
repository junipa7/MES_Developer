SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO






-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Machine정보를 조회한다
-- ======================================================================
-- EXEC dbo.Machine_Select_Lengthwise 'M0001'
CREATE OR ALTER PROCEDURE [dbo].[Machine_Lengthwise](
	@Machine	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @Name			varchar(50)
			,@Factory		varchar(50)
			,@Line			varchar(50)
			,@Process		varchar(50)
			,@ProcessName	varchar(50)
			,@CycleType		varchar(50)
			,@Cycle			varchar(50)
			,@StopID		varchar(50)
			,@Status		varchar(50)
			,@EventTime		varchar(50)
			,@EventUser		varchar(50);

	SELECT	 @Name = [Name]
			,@Factory = CAST(Factory as varchar(50))
			,@Line = CAST(Line as varchar(50))
			,@Process = CAST(Process as varchar(50))
			,@CycleType = CycleType
			,@Cycle = CAST(Cycle as varchar(50))
			,@StopID = CAST(StopID as varchar(50))
			,@Status = [Status]
			,@EventTime = CONVERT(varchar(50), EventTime, 23)
			,@EventUser = EventUser
	FROM dbo.Machine WITH(NOLOCK)
	WHERE Machine = @Machine

	SELECT	@ProcessName = Name FROM dbo.Process  WITH(NOLOCK) WHERE Process = @Process


	SELECT @Factory + '공장 ' + @Line +' Line' as XXXX
	UNION ALL SELECT @Name
	UNION ALL SELECT @Process
	UNION ALL SELECT @ProcessName
	UNION ALL SELECT @Cycle + ' ' + @CycleType
	UNION ALL SELECT @StopID
	UNION ALL SELECT @Status
	UNION ALL SELECT @EventTime
	UNION ALL SELECT @EventUser

	return 0
END
GO
