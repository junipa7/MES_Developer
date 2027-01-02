SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO





-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	Management정보를 조회한다
-- ======================================================================
-- EXEC dbo.Management_Lengthwise 'HP22120001'
CREATE OR ALTER PROCEDURE [dbo].[Management_Lengthwise](
	 @Management	varchar(50)
)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE  @Name		varchar(50)
			,@Routing	int
			,@Customer	varchar(50)
			,@Memory	varchar(50)
			,@PCB		varchar(50)
			,@Lens		varchar(50)
			,@Battery	varchar(50)
			,@CPU		varchar(50)
			,@Screen	varchar(50)
			,@LotSize	varchar(50)
			,@EventTime	datetime
			,@EventUser	varchar(50)









	SELECT	 @Name		= Name
			,@Routing	= Routing
			,@Customer	= Customer
			,@Memory	= Memory
			,@PCB		= PCB
			,@Lens		= Lens
			,@Battery	= Battery
			,@CPU		= CPU
			,@Screen	= Screen
			,@LotSize	= LotSize
			,@EventTime	= EventTime
			,@EventUser	= EventUser
	FROM dbo.Management WITH(NOLOCK)
	WHERE Management = @Management


	SELECT @Management as Management
	UNION ALL SELECT @Name
	UNION ALL SELECT cast(@Routing as varchar(50))
	UNION ALL SELECT @Customer
	UNION ALL SELECT @Memory
	UNION ALL SELECT @PCB
	UNION ALL SELECT @Lens
	UNION ALL SELECT @Battery
	UNION ALL SELECT @CPU
	UNION ALL SELECT @Screen
	UNION ALL SELECT cast(@LotSize as varchar(50))
	UNION ALL SELECT CONVERT(varchar(50), @EventTime, 20)
	UNION ALL SELECT @EventUser

	return 0
END
GO
