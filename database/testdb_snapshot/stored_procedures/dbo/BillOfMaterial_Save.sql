SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO



-- ======================================================================
-- Author:		Seunghoon Lee
-- Create date: 2022-12-30
-- Description:	BillOfMaterial Table에 Data를 저장한다
-- ======================================================================
-- EXEC dbo.BillOfMaterial_Save 'L23010024', 2, '1001,22;1002,11', GETDATE(), '이승훈' 
CREATE OR ALTER PROCEDURE [dbo].[BillOfMaterial_Save](
	 @Management	varchar(50)
	,@Seq			smallint
	,@Level			smallint
	,@Parents		varchar(50)
	,@Material		varchar(50)
	,@Name			varchar(50)
	,@Type			varchar(50)
	,@Process		smallint
	,@ProcName		varchar(50)
	,@Qty			smallint
	,@EventTime		datetime
	,@EventUser		varchar(50)

)
AS
BEGIN
	SET NOCOUNT ON

	DECLARE @CurrentTime datetime
	SET @CurrentTime = getdate()
	
	IF EXISTS (SELECT * FROM dbo.BillOfMaterial WHERE Management = @Management AND Seq = @Seq)
		UPDATE dbo.BillOfMaterial
		SET	  Level	= @Level
			, Parents	= @Parents
			, Material	= @Material
			, Process	= @Process
			, Qty		= @Qty
			, EventTime	= @CurrentTime
			, EventUser	= @EventUser
		WHERE Management = @Management
		AND Seq = @Seq
	ELSE
		INSERT INTO dbo.BillOfMaterial VALUES (@Management, @Seq, @Level, @Parents, @Material, @Process, @Qty, @CurrentTime, @EventUser)

	return 0

END
GO
